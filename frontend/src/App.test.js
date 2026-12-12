import {demoAdapter, resetDemo} from './demo';

const request = async (role, url, method = 'get', data) => {
  const headers = {Authorization: 'Bearer demo-' + role};
  return (await demoAdapter({headers, method, url: '/api/' + url, data})).data;
};

beforeEach(() => {
  let id = 0;
  Object.defineProperty(window, 'crypto', {
    configurable: true, value: { randomUUID: () => String(++id).padStart(6, '0') }
  });
  resetDemo();
});

test('a complaint progresses from customer submission to staff resolution', async () => {
  const [category] = await request('customer', 'categories/active');
  const complaint = await request('customer', 'complaints', 'post', {
    category:category._id, priority:'Medium', subject:'Room 12', description:'Broken light'
  });
  expect(complaint.status).toBe('Pending');
  const path = 'complaints/' + complaint._id;
  const [staff] = await request('admin', 'admin/staff');
  await request('admin', path+'/assign', 'put', {staffId:staff._id});
  expect((await request('staff','complaints'))[0].status).toBe('Assigned');
  await expect(request('staff',path,'put',{status:'Resolved'})).rejects.toThrow('In Progress');
  for (const status of ['In Progress','Resolved']) {
    await request('staff',path,'put',{status});
  }
  const [updated] = await request('customer','complaints');
  expect(updated.resolvedDate).toBeTruthy();
  expect(updated.reference).toBe(complaint.reference);
  expect(updated.status).toBe('Resolved');
  resetDemo();
  expect(await request('customer','complaints')).toHaveLength(3);
});

test('inactive categories are hidden and duplicate names are rejected', async () => {
  await request('admin','categories','post',{name:'Parking',status:'Inactive'});
  await expect(request('admin','categories','post',{name:'parking'})).rejects.toThrow('unique');
  const active = await request('customer','categories/active');
  expect(active.some(c=>c.name==='Parking')).toBe(false);
});
