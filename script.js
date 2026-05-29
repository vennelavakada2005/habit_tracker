// Habit Tracker - Vanilla JS
// Author: Generated

// Data model and storage
const STORAGE_KEY = 'habit_tracker_v1';

let state = {
  habits: [], // {id, name, createdAt, history: [isoDates]}
  reminder: null,
  filter: 'all',
  sort: 'created',
};

// Utils
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
const todayISO = () => new Date().toISOString().slice(0,10);
const daysAgo = n => {
  const d = new Date(); d.setDate(d.getDate()-n); return d.toISOString().slice(0,10);
};

function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function load() { const raw = localStorage.getItem(STORAGE_KEY); if(raw) state = JSON.parse(raw); }

// CRUD operations
function addHabit(name){
  const h = { id: uid(), name: name.trim(), createdAt: new Date().toISOString(), history: [] };
  state.habits.unshift(h); save(); render();
}

function deleteHabit(id){ state.habits = state.habits.filter(h=>h.id!==id); save(); render(); }

function editHabit(id,newName){ const h = state.habits.find(x=>x.id===id); if(h){ h.name=newName; save(); render(); } }

function toggleComplete(id,iso){
  const h = state.habits.find(x=>x.id===id); if(!h) return;
  const idx = h.history.indexOf(iso);
  if(idx>=0) h.history.splice(idx,1); else h.history.push(iso);
  save(); render();
}

// Stats
function completedTodayCount(){ const iso = todayISO(); return state.habits.filter(h=>h.history.includes(iso)).length }

function completionPercent(){ const total = state.habits.length; if(!total) return 0; const done = state.habits.filter(h=>h.history.includes(todayISO())).length; return Math.round((done/total)*100); }

function streakForHabit(h){
  // count consecutive days ending today
  let streak=0; for(let i=0;i<365;i++){ const iso = daysAgo(i); if(h.history.includes(iso)) streak++; else break; } return streak;
}

function currentStreak(){
  // best streak among habits
  return state.habits.reduce((m,h)=>Math.max(m,streakForHabit(h)),0);
}

// Render
const el = id => document.getElementById(id);
function render(){ renderDashboard(); renderHabits(); renderStats(); }

function renderDashboard(){ el('total-habits').textContent = state.habits.length; el('completed-today').textContent = completedTodayCount(); el('current-streak').textContent = currentStreak(); renderWeeklyChart(); }

function renderWeeklyChart(){ const container = el('weekly-chart'); container.innerHTML=''; for(let i=6;i>=0;i--){ const iso=daysAgo(i); const count = state.habits.filter(h=>h.history.includes(iso)).length; const bar = document.createElement('div'); bar.className='bar'; bar.style.width = Math.max(6, (count/state.habits.length||0)*100)+'%'; bar.title = `${iso}: ${count}`; bar.style.height='12px'; bar.style.background='linear-gradient(90deg,var(--accent),var(--accent-2))'; bar.style.margin='6px 0'; container.appendChild(bar); } }

function renderHabits(){ const list = el('habits-list'); list.innerHTML=''; const template = document.getElementById('habit-template'); let items = [...state.habits]; if(state.filter==='completed') items = items.filter(h=>h.history.includes(todayISO())); if(state.filter==='pending') items = items.filter(h=>!h.history.includes(todayISO())); if(state.sort==='name') items.sort((a,b)=>a.name.localeCompare(b.name));
  for(const h of items){ const node = template.content.cloneNode(true); const card = node.querySelector('.habit-card'); card.dataset.id = h.id; node.querySelector('.habit-name').textContent = h.name; node.querySelector('.streak').textContent = streakForHabit(h);
    // history calendar (7 days)
    const hist = node.querySelector('.history'); hist.innerHTML=''; for(let i=6;i>=0;i--){ const iso = daysAgo(i); const dot = document.createElement('div'); dot.className='cell'; if(h.history.includes(iso)) dot.classList.add('completed'); dot.title = iso; dot.addEventListener('click',()=>toggleComplete(h.id,iso)); hist.appendChild(dot); }
    // complete today button
    const btn = node.querySelector('.complete-btn'); btn.textContent = h.history.includes(todayISO()) ? '✔' : '+'; btn.addEventListener('click',()=>toggleComplete(h.id,todayISO()));
    // edit
    node.querySelector('.edit').addEventListener('click',()=>{ const newName = prompt('Edit habit name', h.name); if(newName) editHabit(h.id,newName); });
    node.querySelector('.delete').addEventListener('click',()=>{ if(confirm('Delete habit?')) deleteHabit(h.id); });
    list.appendChild(node);
  }
}

function renderStats(){ const pct = completionPercent(); const wrap = el('completion-percent'); wrap.querySelector('.value').textContent = pct + '%'; wrap.querySelector('.progress-bar').style.width = pct + '%';
  // badges (simple)
  const badges = el('badges'); badges.innerHTML=''; if(state.habits.length>=5) badges.appendChild(badgeNode('Rising Star'));
  if(currentStreak()>=7) badges.appendChild(badgeNode('7-Day Streak'));
}

function badgeNode(name){ const b = document.createElement('div'); b.className='badge'; b.textContent = name; return b; }

// UI bindings
function setupBindings(){ el('add-btn').addEventListener('click',()=>{ const v = el('new-habit').value; if(v.trim()) { addHabit(v); el('new-habit').value=''; } });
  document.querySelectorAll('.filter').forEach(f=>f.addEventListener('click',e=>{ document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active')); e.target.classList.add('active'); state.filter = e.target.dataset.filter; save(); render(); }));
  el('search').addEventListener('input',e=>{ const q = e.target.value.toLowerCase(); document.querySelectorAll('.habit-card').forEach(c=>{ const name=c.querySelector('.habit-name').textContent.toLowerCase(); c.style.display = name.includes(q)?'':'none'; }); });
  el('export-btn').addEventListener('click',()=>{ const data = JSON.stringify(state); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data],{type:'application/json'})); a.download = 'habits.json'; document.body.appendChild(a); a.click(); a.remove(); });
  el('import-file').addEventListener('change',e=>{ const f = e.target.files[0]; if(!f) return; const reader=new FileReader(); reader.onload=ev=>{ try{ const imported = JSON.parse(ev.target.result); if(imported.habits) { state = imported; save(); render(); alert('Imported'); } }catch(err){ alert('Invalid file'); } }; reader.readAsText(f); });
  el('toggle-theme').addEventListener('click',()=>{ document.body.classList.toggle('light'); });
  el('set-reminder').addEventListener('click',()=>{ const t = el('reminder-time').value; if(t) { state.reminder = t; save(); alert('Reminder set for '+t); } });
}

// Reminder check (simple in-page scheduler)
function startReminderLoop(){ if(!('Notification' in window)) return; setInterval(()=>{
  if(!state.reminder) return; const now = new Date(); const hh = String(now.getHours()).padStart(2,'0'); const mm = String(now.getMinutes()).padStart(2,'0'); const cur = `${hh}:${mm}`; if(cur===state.reminder && !localStorage.getItem('reminded_'+todayISO())){
    Notification.requestPermission().then(p=>{ if(p==='granted'){ new Notification('Habitly Reminder','Time to complete your habits today!'); localStorage.setItem('reminded_'+todayISO(), '1'); } else alert('Reminder: time to complete your habits!'); }); }
 }, 60_000); }

// Init
function init(){ load(); setupBindings(); render(); startReminderLoop(); // sample quote
  const quotes = ['Small steps every day.','Consistency is the key.','Progress > Perfection.']; el('quote').textContent = quotes[Math.floor(Math.random()*quotes.length)];
}

document.addEventListener('DOMContentLoaded', init);
