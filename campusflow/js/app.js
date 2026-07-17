import { auth, db } from './firebase-config.js';
import { 
  signOut, 
  onAuthStateChanged,
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  getDocs, 
  addDoc, 
  deleteDoc, 
  updateDoc,
  query,
  where,
  orderBy,
  limit
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
  getFirestore 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const { showToast } = await import('./auth.js');

// Theme Management
const themeToggle = document.getElementById('themeToggle');
const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);

themeToggle?.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
});

// Mobile Menu
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const sidebar = document.getElementById('sidebar');

mobileMenuBtn?.addEventListener('click', () => {
  sidebar.classList.toggle('open');
});

// Auth Guard
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = 'index.html';
    return;
  }
  
  loadUserInfo(user);
  initPage();
});

// User Info
async function loadUserInfo(user) {
  const userInfo = document.getElementById('userInfo');
  if (!userInfo) return;
  
  try {
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const userData = userDoc.exists() ? userDoc.data() : {};
    const displayName = userData.displayName || user.email?.split('@')[0] || 'Student';
    const email = user.email || '';
    
    userInfo.innerHTML = `
      <div style="width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%); display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 0.9rem;">
        ${displayName.charAt(0).toUpperCase()}
      </div>
      <div>
        <div style="font-weight: 600; font-size: 0.9rem; line-height: 1.2;">${displayName}</div>
        <div style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.2;">${email}</div>
      </div>
    `;
  } catch (error) {
    console.error('Error loading user info:', error);
  }
}

// Page Initialization
function initPage() {
  const path = window.location.pathname;
  const page = path.split('/').pop() || 'dashboard.html';
  
  switch(page) {
    case 'dashboard.html':
      initDashboard();
      break;
    case 'courses.html':
      initCourses();
      break;
    case 'gpa-calculator.html':
      initGPACalculator();
      break;
    case 'assignments.html':
      initAssignments();
      break;
    case 'notices.html':
      initNotices();
      break;
    case 'profile.html':
      initProfile();
      break;
  }
  
  // Active nav link
  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href') === page) {
      link.classList.add('active');
    }
  });
}

// Dashboard
async function initDashboard() {
  // Load recent notices
  const noticesGrid = document.getElementById('recentNotices');
  if (noticesGrid) {
    try {
      const noticesRef = collection(db, 'notices');
      const q = query(noticesRef, orderBy('date', 'desc'), limit(3));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        noticesGrid.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 1rem;">No notices yet.</div>';
        return;
      }
      
      noticesGrid.innerHTML = snapshot.docs.map(doc => {
        const notice = doc.data();
        const date = new Date(notice.date).toLocaleDateString();
        return `
          <div style="padding: 1rem; background: var(--bg-primary); border-radius: 12px; border-left: 4px solid var(--primary);">
            <div style="font-weight: 600; margin-bottom: 0.25rem;">${notice.title || 'Untitled'}</div>
            <div style="font-size: 0.85rem; color: var(--text-secondary);">${notice.content || ''}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.5rem;">${date}</div>
          </div>
        `;
      }).join('');
    } catch (error) {
      console.error('Error loading notices:', error);
      noticesGrid.innerHTML = '<div style="color: var(--text-muted);">Failed to load notices.</div>';
    }
  }
  
  // Load upcoming deadlines
  const deadlinesGrid = document.getElementById('upcomingDeadlines');
  if (deadlinesGrid) {
    try {
      const assignmentsRef = collection(db, 'assignments');
      const q = query(assignmentsRef, where('status', '!=', 'submitted'), limit(3));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        deadlinesGrid.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 1rem;">No upcoming deadlines.</div>';
        return;
      }
      
      deadlinesGrid.innerHTML = snapshot.docs.map(doc => {
        const assignment = doc.data();
        const dueDate = new Date(assignment.dueDate).toLocaleDateString();
        const statusColors = {
          pending: 'var(--accent)',
          overdue: 'var(--danger)'
        };
        return `
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-primary); border-radius: 12px;">
            <div>
              <div style="font-weight: 600;">${assignment.title || 'Untitled'}</div>
              <div style="font-size: 0.85rem; color: var(--text-secondary);">${assignment.course || ''}</div>
            </div>
            <div style="text-align: right;">
              <div style="font-weight: 600; color: ${statusColors[assignment.status] || 'var(--text-primary)'};">${dueDate}</div>
              <span class="badge badge-${assignment.status === 'pending' ? 'warning' : 'danger'}">${assignment.status}</span>
            </div>
          </div>
        `;
      }).join('');
    } catch (error) {
      console.error('Error loading deadlines:', error);
      deadlinesGrid.innerHTML = '<div style="color: var(--text-muted);">Failed to load deadlines.</div>';
    }
  }
}

// Courses
async function initCourses() {
  const coursesGrid = document.getElementById('coursesGrid');
  const searchInput = document.getElementById('courseSearch');
  const categoryFilter = document.getElementById('categoryFilter');
  
  const courses = [
    { id: 1, name: 'Data Structures & Algorithms', code: 'CS201', credits: 3, category: 'Computer Science', instructor: 'Dr. Smith', seats: 25 },
    { id: 2, name: 'Database Management Systems', code: 'CS301', credits: 3, category: 'Computer Science', instructor: 'Prof. Johnson', seats: 30 },
    { id: 3, name: 'Linear Algebra', code: 'MATH201', credits: 4, category: 'Mathematics', instructor: 'Dr. Brown', seats: 40 },
    { id: 4, name: 'Physics II', code: 'PHY201', credits: 4, category: 'Physics', instructor: 'Dr. Davis', seats: 35 },
    { id: 5, name: 'English Literature', code: 'LIT101', credits: 3, category: 'Literature', instructor: 'Prof. Wilson', seats: 28 },
    { id: 6, name: 'Software Engineering', code: 'CS401', credits: 3, category: 'Computer Science', instructor: 'Dr. Lee', seats: 22 },
    { id: 7, name: 'Calculus III', code: 'MATH301', credits: 4, category: 'Mathematics', instructor: 'Prof. Garcia', seats: 30 },
    { id: 8, name: 'Modern Physics', code: 'PHY301', credits: 3, category: 'Physics', instructor: 'Dr. Martinez', seats: 25 }
  ];
  
  function renderCourses(filteredCourses) {
    coursesGrid.innerHTML = filteredCourses.map(course => `
      <div class="card course-card" data-id="${course.id}">
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
          <span class="badge badge-primary">${course.code}</span>
          <span style="font-size: 0.85rem; color: var(--text-muted);">${course.credits} Credits</span>
        </div>
        <h3 style="font-size: 1.1rem; font-weight: 700; margin-bottom: 0.5rem;">${course.name}</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 0.5rem;">Instructor: ${course.instructor}</p>
        <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 1rem;">Category: ${course.category}</p>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.85rem; color: var(--text-muted);">${course.seats} seats available</span>
          <button class="btn btn-primary btn-sm register-btn" data-id="${course.id}">Register</button>
        </div>
      </div>
    `).join('');
    
    // Add event listeners
    document.querySelectorAll('.register-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const courseId = parseInt(btn.dataset.id);
        await registerCourse(courseId);
      });
    });
  }
  
  async function registerCourse(courseId) {
    const user = auth.currentUser;
    if (!user) return;
    
    try {
      const registration = {
        courseId: courseId,
        userId: user.uid,
        registeredAt: new Date().toISOString(),
        status: 'enrolled'
      };
      
      await setDoc(doc(collection(db, 'registrations')), registration);
      showToast('Course registered successfully!', 'success');
      
      btn.textContent = 'Registered';
      btn.disabled = true;
      btn.classList.remove('btn-primary');
      btn.classList.add('btn-secondary');
    } catch (error) {
      showToast('Error registering course: ' + error.message, 'error');
    }
  }
  
  // Search and filter
  function filterCourses() {
    const search = searchInput.value.toLowerCase();
    const category = categoryFilter.value;
    
    const filtered = courses.filter(course => {
      const matchesSearch = course.name.toLowerCase().includes(search) || 
                           course.code.toLowerCase().includes(search) ||
                           course.instructor.toLowerCase().includes(search);
      const matchesCategory = !category || course.category === category;
      return matchesSearch && matchesCategory;
    });
    
    renderCourses(filtered);
  }
  
  searchInput?.addEventListener('input', filterCourses);
  categoryFilter?.addEventListener('change', filterCourses);
  
  renderCourses(courses);
}

// GPA Calculator
function initGPACalculator() {
  const form = document.getElementById('gpaForm');
  const courseList = document.getElementById('courseList');
  let courses = JSON.parse(localStorage.getItem('gpaCourses') || '[]');
  
  function updateGPA() {
    if (courses.length === 0) {
      document.getElementById('gpaValue').textContent = '0.00';
      document.getElementById('totalCredits').textContent = '0';
      document.getElementById('totalPoints').textContent = '0.0';
      document.getElementById('courseCount').textContent = '0';
      return;
    }
    
    let totalPoints = 0;
    let totalCredits = 0;
    
    courses.forEach(course => {
      totalPoints += parseFloat(course.grade) * parseInt(course.credits);
      totalCredits += parseInt(course.credits);
    });
    
    const gpa = totalPoints / totalCredits;
    document.getElementById('gpaValue').textContent = gpa.toFixed(2);
    document.getElementById('totalCredits').textContent = totalCredits;
    document.getElementById('totalPoints').textContent = totalPoints.toFixed(1);
    document.getElementById('courseCount').textContent = courses.length;
  }
  
  function renderCourses() {
    if (courses.length === 0) {
      courseList.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-muted);">No courses added yet. Add your first course above.</div>';
      return;
    }
    
    courseList.innerHTML = courses.map((course, index) => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-primary); border-radius: 12px;">
        <div>
          <div style="font-weight: 600;">${course.name}</div>
          <div style="font-size: 0.85rem; color: var(--text-secondary);">${course.credits} credits | Grade: ${course.grade}</div>
        </div>
        <button class="btn btn-danger btn-sm delete-course" data-index="${index}">Delete</button>
      </div>
    `).join('');
    
    document.querySelectorAll('.delete-course').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.dataset.index);
        courses.splice(index, 1);
        localStorage.setItem('gpaCourses', JSON.stringify(courses));
        renderCourses();
        updateGPA();
      });
    });
  }
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('courseName').value;
    const credits = parseInt(document.getElementById('creditHours').value);
    const grade = parseFloat(document.getElementById('grade').value);
    
    courses.push({ name, credits, grade });
    localStorage.setItem('gpaCourses', JSON.stringify(courses));
    
    form.reset();
    renderCourses();
    updateGPA();
    showToast('Course added!', 'success');
  });
  
  renderCourses();
  updateGPA();
}

// Assignments
function initAssignments() {
  const table = document.getElementById('assignmentTable');
  const searchInput = document.getElementById('assignmentSearch');
  const statusFilter = document.getElementById('statusFilter');
  const uploadBtn = document.getElementById('uploadBtn');
  
  const assignments = [
    { id: 1, course: 'Data Structures', title: 'Binary Tree Implementation', dueDate: '2026-07-20', status: 'pending' },
    { id: 2, course: 'Database Systems', title: 'SQL Query Optimization', dueDate: '2026-07-18', status: 'pending' },
    { id: 3, course: 'Software Engineering', title: 'Project Proposal', dueDate: '2026-07-15', status: 'submitted' },
    { id: 4, course: 'Physics II', title: 'Lab Report - Waves', dueDate: '2026-07-22', status: 'pending' },
    { id: 5, course: 'Linear Algebra', title: 'Matrix Operations', dueDate: '2026-07-12', status: 'graded' }
  ];
  
  function renderAssignments(filtered) {
    const data = filtered || assignments;
    
    if (data.length === 0) {
      table.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 3rem; color: var(--text-muted);">No assignments found.</td></tr>';
      return;
    }
    
    const statusColors = {
      pending: 'warning',
      submitted: 'primary',
      graded: 'success'
    };
    
    table.innerHTML = data.map(a => {
      const dueDate = new Date(a.dueDate).toLocaleDateString();
      return `
        <tr>
          <td><strong>${a.course}</strong></td>
          <td>${a.title}</td>
          <td>${dueDate}</td>
          <td><span class="badge badge-${statusColors[a.status]}">${a.status}</span></td>
          <td>
            ${a.status === 'pending' ? `<button class="btn btn-primary btn-sm" onclick="submitAssignment(${a.id})">Submit</button>` : 
              a.status === 'submitted' ? '<span style="color: var(--secondary);">Submitted</span>' : 
              '<span style="color: var(--primary);">Graded</span>'}
          </td>
        </tr>
      `;
    }).join('');
  }
  
  window.submitAssignment = async (id) => {
    const assignment = assignments.find(a => a.id === id);
    if (assignment) {
      assignment.status = 'submitted';
      renderAssignments();
      showToast('Assignment submitted!', 'success');
    }
  };
  
  uploadBtn?.addEventListener('click', () => {
    showToast('File upload feature ready for integration', 'info');
  });
  
  function filterAssignments() {
    const search = searchInput.value.toLowerCase();
    const status = statusFilter.value;
    
    const filtered = assignments.filter(a => {
      const matchesSearch = a.title.toLowerCase().includes(search) || 
                           a.course.toLowerCase().includes(search);
      const matchesStatus = !status || a.status === status;
      return matchesSearch && matchesStatus;
    });
    
    renderAssignments(filtered);
  }
  
  searchInput?.addEventListener('input', filterAssignments);
  statusFilter?.addEventListener('change', filterAssignments);
  
  renderAssignments();
}

// Notices
function initNotices() {
  const noticesGrid = document.getElementById('noticesGrid');
  const searchInput = document.getElementById('noticeSearch');
  
  const notices = [
    { id: 1, title: 'Midterm Exam Schedule Released', content: 'The midterm examination schedule for Fall 2024 has been released. Check your exam dates and locations.', date: '2026-07-14', category: 'Academic', priority: 'high' },
    { id: 2, title: 'Campus Maintenance Notice', content: 'The main library will be closed for maintenance from July 20-22. Alternative study spaces are available.', date: '2026-07-12', category: 'General', priority: 'medium' },
    { id: 3, title: 'Guest Lecture: AI in Healthcare', content: 'Join us for an insightful lecture on Artificial Intelligence applications in modern healthcare systems.', date: '2026-07-10', category: 'Events', priority: 'low' },
    { id: 4, title: 'Scholarship Applications Open', content: 'Applications for the Fall 2024 merit-based scholarships are now open. Deadline is August 15.', date: '2026-07-08', category: 'Academic', priority: 'high' }
  ];
  
  function renderNotices(filtered) {
    const data = filtered || notices;
    
    if (data.length === 0) {
      noticesGrid.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-muted); grid-column: 1 / -1;">No notices found.</div>';
      return;
    }
    
    noticesGrid.innerHTML = data.map(notice => {
      const date = new Date(notice.date).toLocaleDateString();
      const priorityColors = {
        high: 'danger',
        medium: 'warning',
        low: 'primary'
      };
      return `
        <div class="card" style="cursor: pointer; border-left: 4px solid var(--${priorityColors[notice.priority]});">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.75rem;">
            <span class="badge badge-${priorityColors[notice.priority]}">${notice.priority}</span>
            <span style="font-size: 0.85rem; color: var(--text-muted);">${date}</span>
          </div>
          <h3 style="font-size: 1.1rem; font-weight: 700; margin-bottom: 0.5rem;">${notice.title}</h3>
          <p style="color: var(--text-secondary); font-size: 0.95rem; margin-bottom: 1rem;">${notice.content}</p>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span class="badge badge-primary">${notice.category}</span>
            <button class="btn btn-secondary btn-sm" onclick="showToast('Notice details coming soon!', 'info')">Read More</button>
          </div>
        </div>
      `;
    }).join('');
  }
  
  function filterNotices() {
    const search = searchInput.value.toLowerCase();
    const filtered = notices.filter(n => 
      n.title.toLowerCase().includes(search) || 
      n.content.toLowerCase().includes(search) ||
      n.category.toLowerCase().includes(search)
    );
    renderNotices(filtered);
  }
  
  searchInput?.addEventListener('input', filterNotices);
  renderNotices();
}

// Profile
function initProfile() {
  const profileForm = document.getElementById('profileForm');
  
  profileForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;
    
    const fullName = document.getElementById('fullName').value;
    const department = document.getElementById('department').value;
    const phone = document.getElementById('phone').value;
    const address = document.getElementById('address').value;
    
    try {
      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        displayName: fullName,
        department,
        phone,
        address,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      
      // Update UI
      document.getElementById('profileName').textContent = fullName;
      document.getElementById('profileEmail').textContent = user.email;
      document.getElementById('profileInitial').textContent = fullName.charAt(0).toUpperCase();
      
      showToast('Profile updated successfully!', 'success');
    } catch (error) {
      showToast('Error updating profile: ' + error.message, 'error');
    }
  });
}

// Logout
document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  try {
    await signOut(auth);
    window.location.href = 'index.html';
  } catch (error) {
    showToast('Error logging out: ' + error.message, 'error');
  }
});
