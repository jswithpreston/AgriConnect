import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';

// Chainable, awaitable stand-in for the Supabase query builder.
const builder: any = new Proxy(
  {},
  {
    get: (_t, prop) => {
      if (prop === 'then') return (resolve: any) => resolve({ data: null, error: null });
      return () => builder;
    },
  }
);
vi.mock('../src/config/supabase', () => ({ supabase: { from: () => builder, rpc: () => builder } }));

import { app } from '../src/app';
import { generateToken } from '../src/middleware/auth';

describe('auth', () => {
  it('rejects registration with an invalid body', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', phone: 'abc', password: 'short', role: 'admin' });
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  it('rejects login without credentials', async () => {
    expect((await request(app).post('/api/auth/login').send({})).status).toBe(400);
  });

  it('requires a token on protected routes', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/chat/conversations')).status).toBe(401);
  });

  it('rejects a token signed with another secret', async () => {
    const jwt = await import('jsonwebtoken');
    const bad = jwt.default.sign({ userId: 'x' }, 'some-other-secret');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${bad}`);
    expect(res.status).toBe(401);
  });
});

describe('listings', () => {
  it('serves /trending instead of treating it as an id', async () => {
    const res = await request(app).get('/api/listings/trending');
    expect(res.status).toBe(200);
  });

  it('rejects a non-uuid listing id', async () => {
    expect((await request(app).get('/api/listings/not-a-uuid')).status).toBe(400);
  });

  it('validates listing creation input', async () => {
    const token = generateToken('11111111-1111-1111-1111-111111111111');
    const res = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${token}`)
      .send({ crop: 'Maize', quantity: -5, price: 'free', quality: 'Z' });
    expect(res.status).toBe(400);
  });
});

describe('chat', () => {
  it('rejects malformed conversation requests', async () => {
    const token = generateToken('11111111-1111-1111-1111-111111111111');
    const res = await request(app)
      .post('/api/chat/conversations')
      .set('Authorization', `Bearer ${token}`)
      .send({ otherUserId: 'a,b)or(id.neq.0' });
    expect(res.status).toBe(400);
  });
});

describe('platform', () => {
  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
  });

  it('sets security headers', async () => {
    const res = await request(app).get('/nope');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
