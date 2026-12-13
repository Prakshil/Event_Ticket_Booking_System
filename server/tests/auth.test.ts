import express from 'express'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { app } from '../src/app'
import { requireAuth } from '../src/middleware/auth'
import { requireAdmin } from '../src/middleware/requireAdmin'

const newUser = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  password: 'Secret@123',
}

const register = (body: object) => request(app).post('/api/auth/register').send(body)
const login = (body: object) => request(app).post('/api/auth/login').send(body)

/**
 * A throwaway route that runs the real middleware chain. The event routes do not exist
 * yet, and the point here is to prove the guards themselves, not any one route.
 */
function adminProbe() {
  const probe = express()
  probe.get('/probe', requireAuth, requireAdmin, (_req, res) => {
    res.json({ ok: true })
  })
  return probe
}

const signToken = (payload: object, expiresIn: jwt.SignOptions['expiresIn'] = '1h') =>
  jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn })

describe('POST /api/auth/register', () => {
  it('creates the user and returns a token with the public user', async () => {
    const res = await register(newUser)

    expect(res.status).toBe(201)
    expect(typeof res.body.token).toBe('string')
    expect(res.body.token.split('.')).toHaveLength(3)
    expect(res.body.user).toMatchObject({
      name: newUser.name,
      email: newUser.email,
      role: 'user',
    })
    expect(res.body.user.id).toBeDefined()
  })

  it('never returns the password hash', async () => {
    const res = await register(newUser)

    expect(res.status).toBe(201)
    expect(res.body.user).not.toHaveProperty('passwordHash')
    expect(res.body).not.toHaveProperty('passwordHash')
    expect(JSON.stringify(res.body)).not.toContain('passwordHash')
    expect(JSON.stringify(res.body)).not.toContain(newUser.password)
  })

  it('ignores a role sent in the body and always creates a normal user', async () => {
    const res = await register({ ...newUser, role: 'admin' })

    expect(res.status).toBe(201)
    expect(res.body.user.role).toBe('user')
  })

  it('rejects a duplicate email with 409', async () => {
    await register(newUser)
    const res = await register(newUser)

    expect(res.status).toBe(409)
    expect(typeof res.body.message).toBe('string')
    expect(res.body.message.length).toBeGreaterThan(0)
  })

  it.each([
    ['missing name', { email: 'x@example.com', password: 'Secret@123' }],
    ['missing email', { name: 'X', password: 'Secret@123' }],
    ['missing password', { name: 'X', email: 'x@example.com' }],
    ['invalid email', { name: 'X', email: 'not-an-email', password: 'Secret@123' }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await register(body)

    expect(res.status).toBe(400)
    expect(typeof res.body.message).toBe('string')
  })
})

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await register(newUser)
  })

  it('returns a token for valid credentials', async () => {
    const res = await login({ email: newUser.email, password: newUser.password })

    expect(res.status).toBe(200)
    expect(typeof res.body.token).toBe('string')
    expect(res.body.user).toMatchObject({ email: newUser.email, role: 'user' })
  })

  it('rejects a wrong password with 401', async () => {
    const res = await login({ email: newUser.email, password: 'wrong-password' })

    expect(res.status).toBe(401)
    expect(typeof res.body.message).toBe('string')
  })

  it('rejects an unknown email with 401 and the same message as a wrong password', async () => {
    const unknown = await login({ email: 'nobody@example.com', password: 'Secret@123' })
    const wrongPassword = await login({ email: newUser.email, password: 'wrong-password' })

    expect(unknown.status).toBe(401)
    // Identical wording on purpose: the response must not reveal which accounts exist.
    expect(unknown.body.message).toBe(wrongPassword.body.message)
  })
})

describe('requireAuth', () => {
  it('rejects a request with no token', async () => {
    const res = await request(adminProbe()).get('/probe').set('Authorization', 'Bearer ')

    expect(res.status).toBe(401)
    expect(typeof res.body.message).toBe('string')
  })

  it('rejects a malformed token', async () => {
    const res = await request(adminProbe())
      .get('/probe')
      .set('Authorization', 'Bearer not-a-jwt')

    expect(res.status).toBe(401)
  })

  it('rejects an expired token', async () => {
    const token = signToken({ sub: '507f1f77bcf86cd799439011', role: 'user' }, -10)
    const res = await request(adminProbe()).get('/probe').set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(401)
  })
})

describe('requireAdmin', () => {
  it('rejects a normal user with 403', async () => {
    const token = signToken({ sub: '507f1f77bcf86cd799439011', role: 'user' })
    const res = await request(adminProbe()).get('/probe').set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(403)
    expect(typeof res.body.message).toBe('string')
  })

  it('lets an admin through', async () => {
    const token = signToken({ sub: '507f1f77bcf86cd799439012', role: 'admin' })
    const res = await request(adminProbe()).get('/probe').set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
  })
})
