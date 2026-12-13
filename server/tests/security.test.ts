import request from 'supertest'
import { app } from '../src/app'
import { env } from '../src/config/env'

/**
 * Proof that the transport guards from D11 are really mounted. The routes themselves
 * answer 401 here, which is fine: these headers are set before any router runs.
 */
describe('transport hardening', () => {
  it('allows the configured client origin', async () => {
    const res = await request(app).get('/api/events').set('Origin', env.CLIENT_ORIGIN)

    expect(res.headers['access-control-allow-origin']).toBe(env.CLIENT_ORIGIN)
  })

  it('asks browsers to keep the declared content type', async () => {
    const res = await request(app).get('/api/events')

    expect(res.headers['x-content-type-options']).toBe('nosniff')
  })

  it('does not advertise the server technology', async () => {
    const res = await request(app).get('/api/events')

    expect(res.headers['x-powered-by']).toBeUndefined()
  })
})
