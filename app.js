const CITIES = { Goa:[15.5439,73.7553], Mumbai:[19.076,72.8777], Delhi:[28.6315,77.2167], Bengaluru:[12.9756,77.6068], Chennai:[13.0418,80.2341], Hyderabad:[17.4156,78.4347] };
// Add places that creators have featured: "Exact place name": "https://reel-link"
const CREATOR_PICKS = {};
const $ = s => document.querySelector(s);
const rs = n => "₹" + Math.round(n).toLocaleString("en-IN");
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
let S = { budget:0, people:1, nights:2, ticket:null, stay:null, food:[] };
try { S = { ...S, ...JSON.parse(localStorage.getItem("trip")) }; } catch {}
let places = [], mapsReady;

const foodCost = () => S.food.reduce((a, f) => a + f.total, 0);
const spent = () => (S.ticket?.total || 0) + (S.stay?.total || 0) + foodCost();

function km([a,b],[c,d]) {
  const r = Math.PI / 180, h = Math.sin((c-a)*r/2)**2 + Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const hotels = city => [["Backpacker Hostel",600,.004,.003],["Budget Inn",1400,-.006,.005],["Comfort Residency",2800,.008,-.006],["Grand Resort",6500,-.01,-.008]]
  .map(([n,price,y,x]) => ({ name:`${city} ${n}`, city, price, lat:CITIES[city][0]+y, lng:CITIES[city][1]+x }));

function list(el, items, empty) {
  el.innerHTML = items.length ? "" : `<li>${empty}</li>`;
  for (const i of items) {
    const li = document.createElement("li");
    li.className = i.picked ? "picked" : "";
    li.innerHTML = `<div>${i.html}</div>`;
    const b = document.createElement("button");
    b.textContent = i.picked ? "Remove" : "Add to trip";
    b.onclick = () => { i.toggle(); render(); };
    li.append(b); el.append(li);
  }
}

function render() {
  try { localStorage.setItem("trip", JSON.stringify(S)); } catch {}
  $("main").hidden = $("#meter").hidden = !S.budget;
  if (!S.budget) return;
  const left = S.budget - spent();
  $("#bar").innerHTML = [[S.ticket?.total,"--sea"],[S.stay?.total,"--sun"],[foodCost(),"--coral"]]
    .map(([v,c]) => `<span style="width:${(v||0)/S.budget*100}%;background:var(${c})"></span>`).join("");
  $("#summary").textContent = `${rs(left)} left of ${rs(S.budget)}. Tickets ${rs(S.ticket?.total||0)}, hotel ${rs(S.stay?.total||0)}, food ${rs(foodCost())}.`;

  const from = $("#from").value, to = $("#to").value, d = km(CITIES[from], CITIES[to]);
  const tickets = from === to ? [] : [["Bus",200,1.6,45],["Train",150,.9,55],["Flight",2500,3,500]].map(([mode,base,rate,speed]) => {
    const total = Math.round(base + rate*d) * S.people, id = `${from}-${to}-${mode}`;
    return { id, mode, total, hours: d/speed + (mode === "Flight" ? 1 : 0) };
  }).filter(t => ($("#mode").value === "All" || t.mode === $("#mode").value) && t.total <= left + (S.ticket?.total||0));
  list($("#ticketList"), tickets.map(t => ({ picked: S.ticket?.id === t.id,
    html:`<b>${t.mode}: ${from} to ${to}</b><br>About ${Math.round(t.hours)} h. ${rs(t.total)} for ${S.people}`,
    toggle:() => S.ticket = S.ticket?.id === t.id ? null : t })),
    from === to ? "Choose two different cities." : "No ticket fits your remaining budget.");

  const rooms = Math.ceil(S.people/2);
  const stays = hotels($("#city").value).map(h => ({ ...h, total:h.price*S.nights*rooms })).filter(h => h.total <= left + (S.stay?.total||0));
  list($("#stayList"), stays.map(h => ({ picked:S.stay?.name === h.name,
    html:`<b>${h.name}</b><br>${rs(h.price)} per night. ${rs(h.total)} for ${rooms} room(s), ${S.nights} night(s)`,
    toggle:() => { S.stay = S.stay?.name === h.name ? null : h; if (S.stay) fillNear(); } })), "No hotel fits your remaining budget.");

  const levels = { PRICE_LEVEL_INEXPENSIVE:250, PRICE_LEVEL_MODERATE:600, PRICE_LEVEL_EXPENSIVE:1500, PRICE_LEVEL_VERY_EXPENSIVE:3000 };
  const score = p => (p.rating||0) * Math.log10((p.userRatingCount||0)+1) + (CREATOR_PICKS[p.displayName.text] ? 100 : 0);
  const food = [...places].sort((a,b) => score(b)-score(a)).map(p => {
    const r = p.priceRange, inr = r?.startPrice?.currencyCode === "INR";
    const each = inr ? (Number(r.startPrice.units||0) + Number(r.endPrice?.units || r.startPrice.units || 0))/2 : levels[p.priceLevel] || 500;
    return { p, each, total:each*S.people, picked:S.food.some(f => f.id === p.id) };
  }).filter(f => f.picked || f.total <= left);
  list($("#foodList"), food.map(({p,each,total,picked}) => {
    const name = p.displayName.text, q = encodeURIComponent(name + " " + (p.formattedAddress||""));
    const reel = CREATOR_PICKS[name];
    return { picked, html:`<b>${esc(name)}</b>${reel ? " (creator pick)" : ""}<br>
      ${p.rating || "No"} rating, ${p.userRatingCount || 0} reviews. About ${rs(each)} per person${p.priceRange || p.priceLevel ? "" : " (price unknown, assumed)"}<br>
      ${picked ? "In your trip" : total <= left*.25 ? "Very affordable" : "Fits your budget"}<br>
      <a href="${esc(p.googleMapsUri)}" target="_blank" rel="noopener">Maps</a>
      <a href="${esc(reel || "https://www.instagram.com/explore/search/keyword/?q="+encodeURIComponent(name))}" target="_blank" rel="noopener">Instagram</a>
      <a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">Video reviews</a>`,
      toggle:() => S.food = picked ? S.food.filter(f => f.id !== p.id) : [...S.food, { id:p.id, total }] };
  }), places.length ? "No place fits your remaining budget." : "Search to see places.");
}

function fillNear() {
  const city = S.stay?.city || $("#city").value;
  $("#near").innerHTML = hotels(city).map(h => `<option value="${h.lat},${h.lng}" ${S.stay?.name === h.name ? "selected" : ""}>${h.name}</option>`).join("") + `<option value="me">My current location</option>`;
  places = []; $("#map").hidden = true;
}

async function showMap(center) {
  mapsReady ||= fetch("/api/config").then(r => r.json()).then(({mapsKey}) => new Promise((ok, no) => {
    if (!mapsKey) return no(new Error("Map key missing"));
    const s = document.createElement("script");
    s.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(mapsKey);
    s.onload = ok; s.onerror = no; document.head.append(s);
  }));
  await mapsReady; $("#map").hidden = false;
  const map = new google.maps.Map($("#map"), { center, zoom:14 });
  new google.maps.Circle({ map, center, radius:3000, fillOpacity:.07, strokeWeight:1 });
  new google.maps.Marker({ map, position:center, label:"H" });
  places.forEach(p => new google.maps.Marker({ map, title:p.displayName.text, position:{ lat:p.location.latitude, lng:p.location.longitude } }));
}

async function search(lat, lng) {
  $("#foodStatus").textContent = "Searching...";
  try {
    const r = await fetch(`/api/places?lat=${lat}&lng=${lng}`), data = await r.json();
    if (!r.ok) throw new Error(data.error);
    places = data.places; render(); $("#foodStatus").textContent = `${places.length} places found.`;
  } catch (e) { $("#foodStatus").textContent = "Search failed: " + e.message; return; }
  showMap({ lat:+lat, lng:+lng }).catch(() => $("#foodStatus").textContent += " Map could not load. Check the browser key.");
}

$("#find").onclick = () => {
  const v = $("#near").value;
  if (v !== "me") return search(...v.split(","));
  navigator.geolocation.getCurrentPosition(p => search(p.coords.latitude, p.coords.longitude),
    () => $("#foodStatus").textContent = "Allow location access, or choose a hotel.");
};
for (const id of ["from","to","city"]) $("#"+id).innerHTML = Object.keys(CITIES).map(c => `<option>${c}</option>`).join("");
$("#from").value = "Chennai"; $("#city").value = S.stay?.city || "Goa";
for (const id of ["from","to","mode"]) $("#"+id).onchange = render;
$("#city").onchange = () => { fillNear(); render(); };
$("#near").onchange = () => { places = []; $("#map").hidden = true; render(); };
$("#setup").onsubmit = e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  S = { budget:+f.budget, people:+f.people, nights:+f.nights, ticket:null, stay:null, food:[] };
  fillNear(); render();
};
function tab(id) {
  document.querySelectorAll("section").forEach(s => s.hidden = s.id !== id);
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.tab === id));
}
document.querySelectorAll("nav button").forEach(b => b.onclick = () => tab(b.dataset.tab));
if (S.budget) for (const k of ["budget","people","nights"]) $("#setup")[k].value = S[k];
fillNear(); tab("tickets"); render();
