const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Application = require('../src/models/Application');

let mongoServer;

const daysFromToday = (days) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

const validPayload = (overrides = {}) => ({
  title: 'Software Engineer Intern',
  type: 'internship',
  organization: 'Acme Corp',
  status: 'applied',
  deadline: daysFromToday(5),
  link: 'https://acme.example.com/jobs/intern',
  notes: 'Submitted resume and cover letter.',
  ...overrides,
});

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({
    instance: { launchTimeout: 30000 },
  });
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await Application.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Health and unknown routes', () => {
  test('GET /api/health returns 200', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('GET unknown route returns 404 with consistent JSON', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Route not found: GET /api/does-not-exist',
      errors: {},
    });
  });
});

describe('POST /api/applications', () => {
  test('creates an application with valid data and default status', async () => {
    const payload = validPayload();
    delete payload.status;

    const res = await request(app).post('/api/applications').send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe(payload.title);
    expect(res.body.data.status).toBe('wishlist');
    expect(res.body.data._id).toBeDefined();
    expect(res.body.data.createdAt).toBeDefined();
    expect(res.body.data.updatedAt).toBeDefined();
  });

  test('saves priority "high" and defaults priority to "medium" when omitted', async () => {
    const highRes = await request(app)
      .post('/api/applications')
      .send(validPayload({ priority: 'high' }));

    expect(highRes.status).toBe(201);
    expect(highRes.body.data.priority).toBe('high');

    const defaultPayload = validPayload();
    delete defaultPayload.priority;
    const defaultRes = await request(app).post('/api/applications').send(defaultPayload);

    expect(defaultRes.status).toBe(201);
    expect(defaultRes.body.data.priority).toBe('medium');
  });

  test('returns 400 when priority is "urgent"', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send(validPayload({ priority: 'urgent' }));

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toHaveProperty('priority');
  });

  test('saves date-only deadline 2026-12-13 and returns 13 Dec in local time', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send(validPayload({ deadline: '2026-12-13' }));

    expect(res.status).toBe(201);

    const saved = new Date(res.body.data.deadline);
    expect(saved.getFullYear()).toBe(2026);
    expect(saved.getMonth()).toBe(11);
    expect(saved.getDate()).toBe(13);
    expect(saved.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })).toBe('13 Dec');
  });

  test('returns 400 with field errors for invalid payload', async () => {
    const res = await request(app).post('/api/applications').send({
      title: '',
      type: 'fellowship',
      organization: '',
      status: 'unknown',
      deadline: 'not-a-date',
      link: 'notaurl',
      notes: 'x'.repeat(501),
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toMatchObject({
      title: expect.any(String),
      type: expect.any(String),
      organization: expect.any(String),
      status: expect.any(String),
      deadline: expect.any(String),
      link: expect.any(String),
      notes: expect.any(String),
    });
  });
});

describe('GET /api/applications and /api/applications/upcoming', () => {
  test('lists all applications and supports type, status, and search filters', async () => {
    await Application.create([
      validPayload({
        title: 'Backend C++ Intern',
        type: 'internship',
        organization: 'Alpha Systems',
        status: 'applied',
      }),
      validPayload({
        title: 'Global AI Hack',
        type: 'hackathon',
        organization: 'DevPost',
        status: 'wishlist',
      }),
      validPayload({
        title: 'Frontend Intern',
        type: 'internship',
        organization: 'Beta Labs',
        status: 'shortlisted',
      }),
    ]);

    const allRes = await request(app).get('/api/applications');
    expect(allRes.status).toBe(200);
    expect(allRes.body.success).toBe(true);
    expect(allRes.body.count).toBe(3);

    const filteredRes = await request(app)
      .get('/api/applications')
      .query({ type: 'internship', status: 'applied' });
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.count).toBe(1);
    expect(filteredRes.body.data[0].title).toBe('Backend C++ Intern');

    const searchTitleRes = await request(app)
      .get('/api/applications')
      .query({ search: 'c++' });
    expect(searchTitleRes.status).toBe(200);
    expect(searchTitleRes.body.count).toBe(1);

    const searchOrgRes = await request(app)
      .get('/api/applications')
      .query({ search: 'beta' });
    expect(searchOrgRes.status).toBe(200);
    expect(searchOrgRes.body.count).toBe(1);
    expect(searchOrgRes.body.data[0].organization).toBe('Beta Labs');
  });

  test('filters by ?priority=high and rejects invalid ?priority=urgent with 400', async () => {
    await Application.create([
      validPayload({ title: 'High Priority Role', priority: 'high' }),
      validPayload({ title: 'Low Priority Role', priority: 'low' }),
      validPayload({ title: 'Medium Priority Role', priority: 'medium' }),
    ]);

    const highRes = await request(app)
      .get('/api/applications')
      .query({ priority: 'high' });

    expect(highRes.status).toBe(200);
    expect(highRes.body.count).toBe(1);
    expect(highRes.body.data[0].title).toBe('High Priority Role');

    const badPriorityRes = await request(app)
      .get('/api/applications')
      .query({ priority: 'urgent' });

    expect(badPriorityRes.status).toBe(400);
    expect(badPriorityRes.body.success).toBe(false);
    expect(badPriorityRes.body.errors).toEqual({
      priority: 'Priority must be low, medium or high',
    });

    const badTypeRes = await request(app)
      .get('/api/applications')
      .query({ type: 'invalid' });
    expect(badTypeRes.status).toBe(400);
    expect(badTypeRes.body.errors).toHaveProperty('type');

    const badStatusRes = await request(app)
      .get('/api/applications')
      .query({ status: 'unknown' });
    expect(badStatusRes.status).toBe(400);
    expect(badStatusRes.body.errors).toHaveProperty('status');
  });

  const seedSortFixtures = async () => {
    const pause = () => new Promise((resolve) => setTimeout(resolve, 15));

    await Application.create(
      validPayload({
        title: 'First Added (Middle Deadline)',
        priority: 'high',
        deadline: daysFromToday(5),
      })
    );
    await pause();
    await Application.create(
      validPayload({
        title: 'Second Added (Latest Deadline)',
        priority: 'low',
        deadline: daysFromToday(10),
      })
    );
    await pause();
    await Application.create(
      validPayload({
        title: 'Third Added (Soonest Deadline)',
        priority: 'high',
        deadline: daysFromToday(2),
      })
    );
  };

  it('sorts items ascending by deadline when ?sort=deadline', async () => {
    await seedSortFixtures();

    const res = await request(app).get('/api/applications').query({ sort: 'deadline' });

    expect(res.status).toBe(200);
    expect(res.body.data.map((item) => item.title)).toEqual([
      'Third Added (Soonest Deadline)',
      'First Added (Middle Deadline)',
      'Second Added (Latest Deadline)',
    ]);
  });

  it('sorts items descending by deadline when ?sort=-deadline', async () => {
    await seedSortFixtures();

    const res = await request(app).get('/api/applications').query({ sort: '-deadline' });

    expect(res.status).toBe(200);
    expect(res.body.data.map((item) => item.title)).toEqual([
      'Second Added (Latest Deadline)',
      'First Added (Middle Deadline)',
      'Third Added (Soonest Deadline)',
    ]);
  });

  it('defaults to newest created first when no sort is given', async () => {
    await seedSortFixtures();

    const res = await request(app).get('/api/applications');

    expect(res.status).toBe(200);
    expect(res.body.data.map((item) => item.title)).toEqual([
      'Third Added (Soonest Deadline)',
      'Second Added (Latest Deadline)',
      'First Added (Middle Deadline)',
    ]);
  });

  it('returns 400 when ?sort=title is passed', async () => {
    const res = await request(app).get('/api/applications').query({ sort: 'title' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toEqual({
      sort: 'Sort must be deadline, -deadline or -createdAt',
    });
  });

  it('combines ?sort=deadline with ?priority=high filter', async () => {
    await seedSortFixtures();

    const res = await request(app)
      .get('/api/applications')
      .query({ sort: 'deadline', priority: 'high' });

    expect(res.status).toBe(200);
    expect(res.body.data.map((item) => item.title)).toEqual([
      'Third Added (Soonest Deadline)',
      'First Added (Middle Deadline)',
    ]);
  });

  test('GET /api/applications/upcoming returns items due in the next 7 days sorted by deadline', async () => {
    await Application.create([
      validPayload({ title: 'Past Deadline', deadline: daysFromToday(-2) }),
      validPayload({ title: 'Due In 6 Days', deadline: daysFromToday(6) }),
      validPayload({ title: 'Due Today', deadline: daysFromToday(0) }),
      validPayload({ title: 'Due In 3 Days', deadline: daysFromToday(3) }),
      validPayload({ title: 'Far Future', deadline: daysFromToday(12) }),
    ]);

    const res = await request(app).get('/api/applications/upcoming');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(3);
    expect(res.body.data.map((item) => item.title)).toEqual([
      'Due Today',
      'Due In 3 Days',
      'Due In 6 Days',
    ]);
  });
});

describe('GET /api/applications/:id', () => {
  test('returns one application for a valid existing id', async () => {
    const created = await Application.create(validPayload());

    const res = await request(app).get(`/api/applications/${created._id}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(String(created._id));
    expect(res.body.data.title).toBe(created.title);
  });

  test('returns 400 for an invalid MongoDB ObjectId', async () => {
    const res = await request(app).get('/api/applications/not-a-valid-id');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toHaveProperty('id');
  });

  test('returns 404 for a valid ObjectId that does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId();

    const res = await request(app).get(`/api/applications/${missingId}`);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Application not found',
      errors: {},
    });
  });
});

describe('PUT /api/applications/:id', () => {
  test('updates an application with valid data', async () => {
    const created = await Application.create(validPayload());

    const res = await request(app)
      .put(`/api/applications/${created._id}`)
      .send({ status: 'shortlisted', notes: 'Passed coding assessment.' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('shortlisted');
    expect(res.body.data.notes).toBe('Passed coding assessment.');
  });

  test('returns 400 when update payload is invalid', async () => {
    const created = await Application.create(validPayload());

    const res = await request(app)
      .put(`/api/applications/${created._id}`)
      .send({ title: '', link: 'invalid-url' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toMatchObject({
      title: expect.any(String),
      link: expect.any(String),
    });
  });

  test('returns 400 for invalid id and 404 for missing id', async () => {
    const badIdRes = await request(app)
      .put('/api/applications/bad-id')
      .send({ status: 'applied' });
    expect(badIdRes.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId();
    const missingRes = await request(app)
      .put(`/api/applications/${missingId}`)
      .send({ status: 'applied' });
    expect(missingRes.status).toBe(404);
  });
});

describe('DELETE /api/applications/:id', () => {
  test('deletes an existing application', async () => {
    const created = await Application.create(validPayload());

    const res = await request(app).delete(`/api/applications/${created._id}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const checkRes = await request(app).get(`/api/applications/${created._id}`);
    expect(checkRes.status).toBe(404);
  });

  test('returns 400 for invalid id and 404 for missing id', async () => {
    const badIdRes = await request(app).delete('/api/applications/123456789012');
    expect(badIdRes.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId();
    const missingRes = await request(app).delete(`/api/applications/${missingId}`);
    expect(missingRes.status).toBe(404);
  });
});
