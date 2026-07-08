// Calendar System Logic for Stanford ERP

class CalendarSystem {
  constructor(role) {
    this.role = role;
    this.currentDate = new Date();
    this.events = [];
    this.init();
  }

  async init() {
    await this.loadEvents();
    this.renderCalendar();
  }

  async loadEvents() {
    try {
      if (window.dataFetcher) {
        this.events = await window.dataFetcher.get('/calendar');
      } else {
        throw new Error('DataFetcher not available');
      }
    } catch (error) {
      console.warn('Failed to fetch calendar events, using fallback:', error);
      const today = new Date();
      this.events = [
        { id: 1, title: 'Semester Starts', date: this.formatDate(new Date(today.getFullYear(), today.getMonth(), 5)) },
        { id: 2, title: 'Mid-term Exams', date: this.formatDate(new Date(today.getFullYear(), today.getMonth(), 15)) },
        { id: 3, title: 'Project Submission', date: this.formatDate(new Date(today.getFullYear(), today.getMonth(), 25)) }
      ];
    }
  }

  formatDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  renderCalendar() {
    const gridId = `${this.role}CalendarGrid`;
    const subtitleId = `${this.role}CalendarSubtitle`;
    const eventsListId = `${this.role}CalendarEvents`;

    const grid = document.getElementById(gridId);
    if (!grid) return;
    
    const subtitle = document.getElementById(subtitleId);
    const eventsList = document.getElementById(eventsListId);

    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    
    // Set subtitle
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    if (subtitle) {
      subtitle.textContent = `${monthNames[month]} ${year}`;
    }

    // Clear grid
    grid.innerHTML = '';
    
    // Add day headers
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const headerRow = document.createElement('div');
    headerRow.className = 'grid grid-cols-7 gap-1 mb-2 text-center text-sm font-semibold text-slate-400';
    days.forEach(day => {
      const el = document.createElement('div');
      el.textContent = day;
      headerRow.appendChild(el);
    });
    grid.appendChild(headerRow);

    const daysContainer = document.createElement('div');
    daysContainer.className = 'grid grid-cols-7 gap-1';

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Empty cells
    for(let i = 0; i < firstDay; i++) {
      const el = document.createElement('div');
      el.className = 'p-2 text-center text-slate-600';
      daysContainer.appendChild(el);
    }

    const today = new Date();
    const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year;

    for(let i = 1; i <= daysInMonth; i++) {
      const el = document.createElement('div');
      const dateStr = this.formatDate(new Date(year, month, i));
      const hasEvent = this.events.some(e => e.date === dateStr);
      let classes = 'p-2 text-center rounded-lg border border-transparent hover:border-slate-500 cursor-pointer transition-colors relative';
      
      if (isCurrentMonth && i === today.getDate()) {
        classes += ' bg-blue-500/20 text-blue-400 font-bold border-blue-500/50';
      } else {
        classes += ' text-slate-200';
      }

      el.className = classes;
      el.innerHTML = `<span>${i}</span>`;
      if (hasEvent) {
          el.innerHTML += `<div class="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 bg-yellow-400 rounded-full"></div>`;
      }
      
      el.onclick = () => {
        document.querySelectorAll(`#${gridId} .border-blue-500`).forEach(n => {
          if (!n.classList.contains('bg-blue-500/20')) {
             n.classList.remove('border-blue-500');
          }
        });
        el.classList.add('border-blue-500');
      };
      
      daysContainer.appendChild(el);
    }

    grid.appendChild(daysContainer);
    if (eventsList) {
      this.renderEvents(eventsList);
    }
  }

  renderEvents(eventsList) {
    eventsList.innerHTML = '';
    
    if (this.events.length === 0) {
      eventsList.innerHTML = '<p class="text-slate-400 text-sm">No upcoming events.</p>';
      return;
    }

    // Only show events from the current view month and beyond
    const currentViewYearStr = this.formatDate(new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1));
    const upcomingEvents = this.events.filter(e => e.date >= currentViewYearStr);

    upcomingEvents.forEach(event => {
      const el = document.createElement('div');
      el.className = 'flex items-center gap-3 p-3 bg-slate-800/50 border border-slate-700/50 rounded-lg shadow-sm';
      el.innerHTML = `
        <div class="mt-1 self-center w-3 h-3 bg-yellow-400 rounded-full shadow-[0_0_8px_rgba(250,204,21,0.6)]"></div>
        <div>
          <p class="font-semibold text-slate-100">${event.title}</p>
          <p class="text-xs text-slate-400">${event.date}</p>
        </div>
      `;
      eventsList.appendChild(el);
    });
  }

  shiftMonth(offset) {
    this.currentDate.setMonth(this.currentDate.getMonth() + offset);
    this.renderCalendar();
  }

  reset() {
    this.currentDate = new Date();
    this.renderCalendar();
  }

  async addEvent(eventData) {
    try {
      if (window.dataFetcher) {
        const newEvent = await window.dataFetcher.post('/calendar', {
          title: eventData.title,
          event_date: eventData.date,
          event_type: eventData.type || 'Event',
          location: eventData.location || '',
          start_time: eventData.time || null
        });
        
        // Check if newEvent is returned correctly from the backend
        if (newEvent && newEvent.id) {
          this.events.push({
            id: newEvent.id,
            title: newEvent.title,
            date: newEvent.event_date
          });
        }
      } else {
        // Fallback for demo
        this.events.push({
          id: Date.now(),
          title: eventData.title,
          date: eventData.date
        });
      }
      this.events.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      this.renderCalendar();
    } catch (error) {
      console.error('Failed to add calendar event:', error);
      if (window.toastManager) window.toastManager.error('Failed to save event to database.');
    }
  }
}

// Global scope initialization for different roles
window.calendarSystems = {};

function initCalendar(role) {
  if (!window.calendarSystems[role]) {
    window.calendarSystems[role] = new CalendarSystem(role);
  }
  return window.calendarSystems[role];
}

// Student handlers
window.studentShiftCalendar = function(offset) { initCalendar('student').shiftMonth(offset); }
window.studentResetCalendar = function() { initCalendar('student').reset(); }
window.studentAddCalendarEvent = async function(e) {
  e.preventDefault();
  const title = document.getElementById('studentEventTitle').value;
  const date = document.getElementById('studentEventDate').value;
  const time = document.getElementById('studentEventTime')?.value;
  const location = document.getElementById('studentEventLocation')?.value;
  const type = document.getElementById('studentEventType')?.value;
  
  await initCalendar('student').addEvent({ title, date, time, location, type });
  e.target.reset();
  if (window.toastManager) window.toastManager.success('Event added successfully!');
}

// Admin handlers
window.adminShiftCalendar = function(offset) { initCalendar('admin').shiftMonth(offset); }
window.adminResetCalendar = function() { initCalendar('admin').reset(); }
window.adminAddCalendarEvent = async function(e) {
  e.preventDefault();
  const title = document.getElementById('adminEventTitle')?.value || 'New Event';
  const date = document.getElementById('adminEventDate')?.value || new Date().toISOString().split('T')[0];
  const time = document.getElementById('adminEventTime')?.value;
  const location = document.getElementById('adminEventLocation')?.value;
  const type = document.getElementById('adminEventType')?.value;

  await initCalendar('admin').addEvent({ title, date, time, location, type });
  if(e.target) e.target.reset();
  if (window.toastManager) window.toastManager.success('Event added successfully!');
}

// Faculty handlers
window.facultyShiftCalendar = function(offset) { initCalendar('faculty').shiftMonth(offset); }
window.facultyResetCalendar = function() { initCalendar('faculty').reset(); }
window.facultyAddCalendarEvent = async function(e) {
  e.preventDefault();
  const title = document.getElementById('facultyEventTitle').value;
  const date = document.getElementById('facultyEventDate').value;
  const time = document.getElementById('facultyEventTime')?.value;
  const location = document.getElementById('facultyEventLocation')?.value;
  const type = document.getElementById('facultyEventType')?.value;

  await initCalendar('faculty').addEvent({ title, date, time, location, type });
  e.target.reset();
  if (window.toastManager) window.toastManager.success('Event added successfully!');
}

// DOM load auto-init
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    if (document.getElementById('studentCalendarGrid')) initCalendar('student');
    if (document.getElementById('adminCalendarGrid')) initCalendar('admin');
    if (document.getElementById('facultyCalendarGrid')) initCalendar('faculty');
  }, 500);
});
