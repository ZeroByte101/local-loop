async function fetchEvents(){
  const res = await fetch('/api/events');
  return res.json();
}

function renderList(items){
  const ul = document.getElementById('events');
  ul.innerHTML = '';
  if(!items.length) ul.innerHTML = '<li>No listings yet.</li>';
  for(const it of items){
    const li = document.createElement('li');
    li.innerHTML = `<strong>${escapeHtml(it.title)}</strong> <span style="color:#666">(${it.category})</span><div style="font-size:13px;color:#444">${it.date}</div><div style="margin-top:6px;color:#333">${escapeHtml(it.description || '')}</div>`;
    ul.appendChild(li);
  }
}

// Leaflet map setup
let map, markersLayer, tempMarker;
function initMap(){
  try{
    map = L.map('map').setView([40.7128, -74.0060], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
    // Use marker cluster group for better visualization
    markersLayer = L.markerClusterGroup();
    map.addLayer(markersLayer);

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      if(tempMarker) markersLayer.removeLayer(tempMarker);
      tempMarker = L.marker([lat, lng], {opacity:0.9});
      markersLayer.addLayer(tempMarker);
      tempMarker.bindPopup('Selected location').openPopup();
      // fill hidden inputs
      const f = document.getElementById('eventForm');
      f.lat.value = lat.toFixed(6);
      f.lon.value = lng.toFixed(6);
    });

    // geolocation button
    const locateBtn = document.getElementById('locateBtn');
    locateBtn.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (!navigator.geolocation) {
        alert('Geolocation not supported');
        return;
      }
      locateBtn.disabled = true;
      locateBtn.textContent = 'Locating…';
      navigator.geolocation.getCurrentPosition((pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        map.setView([lat, lon], 14);
        // add a temporary marker
        if(tempMarker) markersLayer.removeLayer(tempMarker);
        tempMarker = L.marker([lat, lon], {opacity:0.9});
        markersLayer.addLayer(tempMarker);
        tempMarker.bindPopup('Your location').openPopup();
        const f = document.getElementById('eventForm');
        f.lat.value = lat.toFixed(6);
        f.lon.value = lon.toFixed(6);
        locateBtn.disabled = false;
        locateBtn.textContent = 'Use my location';
      }, (err) => {
        alert('Unable to retrieve location');
        locateBtn.disabled = false;
        locateBtn.textContent = 'Use my location';
      });
    });

  } catch (err){
    console.warn('Leaflet init failed', err);
  }
}

function escapeHtml(s){
  if(!s) return '';
  return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c]));
}

document.getElementById('eventForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const f = e.target;
  const data = { title: f.title.value, date: f.date.value, category: f.category.value, description: f.description.value, lat: f.lat.value || null, lon: f.lon.value || null };
  const res = await fetch('/api/events', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(data)});
  if(res.ok){
    f.reset();
    loadAndRender();
  } else {
    const err = await res.json();
    alert('Error: ' + (err.error || res.status));
  }
});

document.getElementById('applyFilters').addEventListener('click', ()=>{
  loadAndRender();
});

async function loadAndRender(){
  const all = await fetchEvents();
  const cat = document.getElementById('filterCategory').value;
  const txt = document.getElementById('textSearch').value.trim().toLowerCase();
  let filtered = all.filter(it => (cat ? it.category === cat : true));
  if(txt) filtered = filtered.filter(it => (it.title + ' ' + (it.description||'')).toLowerCase().includes(txt));
  // sort upcoming
  filtered.sort((a,b)=> new Date(a.date) - new Date(b.date));
  renderList(filtered);
  // update map markers
  if(typeof L !== 'undefined' && markersLayer){
    markersLayer.clearLayers();
    for(const it of filtered){
      if(it.lat != null && it.lon != null){
        const mk = L.marker([it.lat, it.lon]).addTo(markersLayer).bindPopup(`<strong>${escapeHtml(it.title)}</strong><div style="font-size:12px">${escapeHtml(it.date)}</div><div style="font-size:12px">${escapeHtml(it.description||'')}</div>`);
      }
    }
  }
}

// initial load
initMap();
loadAndRender();
