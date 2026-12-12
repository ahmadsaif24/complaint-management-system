// Portfolio mode runs entirely inside this tab. Never forward demo calls to the API.
const key = 'ifn636.demo.1';
const stamp = () => new Date().toISOString();
const uid = () => crypto.randomUUID();
function seed() {
  const profiles = {};
  for (const [role, name] of Object.entries({customer:'Alex Morgan', admin:'Sam Lee', staff:'Jordan Reed'})) {
    profiles[role] = {name, role, id:role, _id:role, email:role+'@example.test'};
  }
  const categories = ['IT support','Facilities','Billing'].map(name =>
    ({name, _id:uid(), status:'Active', createdAt:stamp(), description:name+' requests'}));
  const complaints = ['Campus Wi-Fi drops out in the library','Study room light needs replacing','Duplicate fee on statement'].map((subject,i) => {
    const createdAt = new Date(Date.now() - (i+1)*86400000).toISOString();
    return {_id:uid(), subject, createdAt, updatedAt:createdAt, category:categories[i]._id,
      description:['The connection drops every few minutes on level two.','The overhead light in room 204 flickers.','The same course fee appears twice on my statement.'][i],
      priority:['High','Medium','Low'][i], status:['Pending','Assigned','Resolved'][i],
      reference:'CMP-10000'+i+'-DEMO0'+i, assignedTo:i?'staff':null, assignedDate:i?createdAt:null,
      inProgressDate:i===2?createdAt:null, resolvedDate:i===2?createdAt:null, createdBy:'customer'};
  });
  return {profiles, categories, complaints};
}
const load = () => {
  if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, JSON.stringify(seed()));
  return JSON.parse(sessionStorage.getItem(key));
};
export const resetDemo = () => sessionStorage.removeItem(key);
export const demoUser = role => ({...load().profiles[role], token:'demo-'+role});
function fail(message) {
  throw Object.assign(new Error(message), {response:{status:400,data:{message}}});
}
export async function demoAdapter(config) {
  const db = load();
  const {profiles, categories, complaints} = db;
  const role = String(config.headers.Authorization || '').replace(/^Bearer demo-/, '');
  const user = profiles[role];
  if (!user) fail('Select a demo role first.');
  const admin = role === 'admin';
  const [, , resource, id, action] = config.url.split('?')[0].split('/');
  const method = config.method;
  const data = typeof config.data === 'string' ? JSON.parse(config.data) : config.data || {};
  const done = result => {
    if (method !== 'get') sessionStorage.setItem(key, JSON.stringify(db));
    return {data:result, status:method === 'post'?201:200, statusText:'OK', headers:{}, config};
  };
  if (resource === 'auth' && id === 'profile') {
    if (method === 'put') for (const k of ['name','email','university','address']) {
      if (typeof data[k] === 'string') user[k] = data[k];
    }
    return done(user);
  }
  if (resource === 'admin' && id === 'staff' && admin) return done([profiles.staff]);
  if (resource === 'categories') {
    if (method === 'get' && id === 'active') return done(categories.filter(c=>c.status==='Active'));
    if (!admin) fail('Choose Admin to manage categories.');
    if (method === 'get') return done(categories);
    const index = categories.findIndex(c=>c._id===id);
    if (method !== 'post' && index < 0) fail('Category not found.');
    if (method === 'delete') {
      if (complaints.some(c=>c.category===id)) fail('This category is in use. Set it to Inactive instead.');
      return done(categories.splice(index,1)[0]);
    }
    const name = data.name?.trim();
    if (!name || categories.some(c=>c._id!==id && c.name.toLowerCase()===name.toLowerCase())) fail('Enter a unique category name.');
    const category = index < 0 ? {_id:uid(),createdAt:stamp()} : categories[index];
    Object.assign(category, {name,description:data.description,status:data.status||'Active',updatedAt:stamp()});
    if (index < 0) categories.push(category);
    return done(category);
  }
  if (resource !== 'complaints') fail('This action is unavailable in the demo.');
  const view = c => ({...c, createdBy:profiles[c.createdBy], assignedTo:profiles[c.assignedTo]||null,
    category:categories.find(x=>x._id===c.category)});
  const visible = c => admin || c.createdBy===role || c.assignedTo===role;
  if (method === 'get') return done(complaints.filter(visible).map(view));
  const now = stamp();
  if (method === 'post' || data.category) {
    if (!categories.some(c=>c._id===data.category && c.status==='Active')) fail('Choose an active category.');
  }
  if (method === 'post' && role==='customer') {
    const item = {_id:uid(), subject:data.subject, description:data.description, priority:data.priority,
      category:data.category, createdBy:role, name:user.name, email:user.email, createdAt:now, updatedAt:now,
      reference:'CMP-'+Date.now().toString().slice(-6)+'-'+uid().slice(0,6).toUpperCase(), status:'Pending',assignedTo:null};
    complaints.unshift(item);
    return done(view(item));
  }
  const c = complaints.find(x=>x._id===id && visible(x));
  if (!c) fail('Complaint not found.');
  if (method === 'delete' && (admin || c.createdBy===role)) {
    complaints.splice(complaints.indexOf(c),1);
    return done(view(c));
  }
  if (action === 'assign' && admin) {
    if (!['Pending','Assigned'].includes(c.status)) fail('Work has already started.');
    c.assignedTo = data.staffId || null;
    c.status = c.assignedTo ? 'Assigned' : 'Pending';
    c.assignedDate = c.assignedTo ? now : null;
  } else if (role==='staff' && c.assignedTo===role) {
    const next = {Assigned:'In Progress','In Progress':'Resolved'}[c.status];
    if (!next || data.status!==next) fail(next ? 'Next status: '+next : 'This complaint is resolved.');
    c.status = next;
    c[next==='Resolved'?'resolvedDate':'inProgressDate'] = now;
  } else if (admin || c.createdBy===role) {
    c.description = data.description;
    c.category = data.category;
  } else fail('Action unavailable.');
  c.updatedAt = now;
  return done(view(c));
}
